<?php
namespace MBB;

use MetaBox\Support\Arr;

class Register {
	public const CACHE_OPTION = 'mbb_meta_boxes';

	private $meta_box_post_ids = [];

	public function __construct() {
		add_filter( 'rwmb_meta_boxes', [ $this, 'register_meta_box' ] );
		add_action( 'save_post_meta-box', [ self::class, 'clear_cache' ] );
		add_action( 'deleted_post_meta-box', [ self::class, 'clear_cache' ] );
		foreach ( [ 'added', 'updated', 'deleted' ] as $action ) {
			add_action( "{$action}_post_meta", [ $this, 'clear_cache_on_meta_change' ], 10, 3 );
		}
	}

	public function register_meta_box( $meta_boxes ): array {
		$mbs = LocalJson::is_enabled() ? $this->get_json_meta_boxes() : $this->get_database_meta_boxes();

		// Collect meta boxes first so we can sort them.
		$collected = [];

		foreach ( $mbs as $meta_box ) {
			if ( empty( $meta_box['meta_box'] ) ) {
				continue;
			}

			// Use do_action_ref_array() to pass the reference to the meta box, to be able to modify it.
			// See Extensions\Blocks\CodeToCallbackTransformer.
			// @internal Not a public hook, can change without notice.
			do_action_ref_array( 'mbb_before_register_meta_box', [ &$meta_box ] );

			$settings = $meta_box['settings'] ?? [];

			$object_type = Arr::get( $settings, 'object_type' );

			if ( $object_type === 'post' ) {
				$this->meta_box_post_ids[ $meta_box['meta_box']['id'] ] = $meta_box['meta_box']['id'];
			}

			// Allow WPML to modify the meta box to use translations. JSON meta boxes might not have post_title and post_name.
			if ( isset( $meta_box['post_title'] ) && isset( $meta_box['post_name'] ) ) {
				$post_object = (object) [
					'post_title' => $meta_box['post_title'],
					'post_name'  => $meta_box['post_name'],
				];

				// @internal Not a public hook, can change without notice.
				$meta_box['meta_box'] = apply_filters( 'mbb_meta_box', $meta_box['meta_box'], $post_object );
			}

			$collected[] = $meta_box['meta_box'];
		}

		// Sort by order (ascending), default 0 if missing.
		array_multisort( array_map( fn( $mb ) => (int) ( $mb['order'] ?? 0 ), $collected ), array_keys( $collected ), $collected );
		usort( $collected, function ( $a, $b ) {
			$order_a = isset( $a['order'] ) ? (int) $a['order'] : 0;
			$order_b = isset( $b['order'] ) ? (int) $b['order'] : 0;
			return $order_a <=> $order_b;
		} );
		$meta_boxes = array_merge( $meta_boxes, $collected );

		if ( ! empty( $this->meta_box_post_ids ) && is_admin() ) {
			add_action( 'rwmb_enqueue_scripts', [ $this, 'enqueue_assets' ] );
		}

		return $meta_boxes;
	}

	private function get_json_meta_boxes(): array {
		$meta_boxes = [];

		foreach ( JsonService::get_registration_items( 'meta-box' ) as $item ) {
			if ( ! empty( $item['data'] ) ) {
				$meta_boxes[] = $item['data'];
			}
		}

		return $meta_boxes;
	}

	public function get_database_meta_boxes(): array {
		$lang  = self::get_cache_key();
		$cache = get_option( self::CACHE_OPTION );
		// Plugin update may change unparse output.
		$cache = is_array( $cache ) && ( $cache['version'] ?? '' ) === MBB_VER ? $cache : [ 'version' => MBB_VER ];
		if ( isset( $cache[ $lang ] ) && is_array( $cache[ $lang ] ) ) {
			return $cache[ $lang ];
		}
		$cache[ $lang ] = JsonService::get_meta_boxes( [ 'post_status' => 'publish' ], 'full' );
		update_option( self::CACHE_OPTION, $cache, false );
		return $cache[ $lang ];
	}

	private static function get_cache_key(): string {
		$lang = apply_filters( 'wpml_current_language', null );
		if ( ! $lang && function_exists( 'pll_current_language' ) ) {
			$lang = pll_current_language();
		}
		return $lang ? (string) $lang : 'default';
	}

	public static function clear_cache(): void {
		delete_option( self::CACHE_OPTION );
	}

	public function clear_cache_on_meta_change( $meta_ids, int $object_id, string $meta_key ): void {
		if ( in_array( $meta_key, [ 'meta_box', 'settings', 'fields' ], true ) && get_post_type( $object_id ) === 'meta-box' ) {
			self::clear_cache();
		}
	}

	public function enqueue_assets(): void {
		wp_enqueue_style( 'mbb-post', MBB_URL . 'assets/css/post.css', [], MBB_VER );
		wp_enqueue_script( 'mbb-post', MBB_URL . 'assets/js/post.js', [], MBB_VER, true );
		\RWMB_Helpers_Field::localize_script_once( 'mbb-post', 'MBB', [
			'meta_box_post_ids' => $this->meta_box_post_ids,
			'base_url'          => get_rest_url( null, 'mbb/redirection-url' ),
			'title'             => __( 'Edit the field group settings', 'meta-box-builder' ),
		] );
	}

	private function has_value( $field ): bool {
		return ! empty( $field['id'] ) && ! in_array( $field['type'], [ 'heading', 'divider', 'button', 'custom_html', 'tab' ], true );
	}
}
