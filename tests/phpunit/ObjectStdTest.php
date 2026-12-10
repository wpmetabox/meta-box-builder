<?php
use MBBParser\Parsers\Field;

class ObjectStdTest extends WP_UnitTestCase {

	private function parse_field( array $settings ): array {
		$parser = new Field( $settings );
		$parser->parse();
		return $parser->get_settings();
	}

	/** Case 1: multiple + std là số → phải thành mảng */
	public function test_multiple_numeric_std_becomes_array() {
		$result = $this->parse_field( [
			'type'       => 'post',
			'field_type' => 'select_advanced',
			'multiple'   => true,
			'std'        => 5,
		] );

		$this->assertSame( [ 5 ], $result['std'] );
	}

	/** Case 2: multiple + std chứa 0 → bỏ 0, giữ array tuần tự */
	public function test_multiple_std_with_zero_reindexes() {
		$result = $this->parse_field( [
			'type'       => 'post',
			'field_type' => 'select_advanced',
			'multiple'   => true,
			'std'        => '0,5',
		] );

		$this->assertSame( [ 5 ], $result['std'] );
		$this->assertSame( [ 0 ], array_keys( $result['std'] ) ); // không còn key lỗ
	}

	/** Case 3: field đơn + std không phải số → bỏ std */
	public function test_single_non_numeric_std_is_unset() {
		$result = $this->parse_field( [
			'type'       => 'post',
			'field_type' => 'select_advanced',
			'multiple'   => false,
			'std'        => 'abc',
		] );

		$this->assertArrayNotHasKey( 'std', $result );
	}

	/** Thêm: multiple + chuỗi nhiều ID */
	public function test_multiple_csv_std_becomes_array() {
		$result = $this->parse_field( [
			'type'       => 'taxonomy',
			'field_type' => 'select_advanced',
			'multiple'   => true,
			'std'        => '1,2,3',
		] );

		$this->assertSame( [ 1, 2, 3 ], $result['std'] );
	}

	/** Thêm: field đơn + std số → giữ nguyên (int) */
	public function test_single_numeric_std_kept() {
		$result = $this->parse_field( [
			'type'       => 'user',
			'field_type' => 'select_advanced',
			'multiple'   => false,
			'std'        => '7',
		] );

		// parse_numeric_values đã ép thành int
		$this->assertSame( 7, $result['std'] );
	}
}
