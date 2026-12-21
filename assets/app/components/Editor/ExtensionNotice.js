import { Notice } from '@wordpress/components';
import { createInterpolateElement } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

const extensionMessage = typeInfo => {
	const label = typeInfo.disabled_label || typeInfo.title;
	const url = typeInfo.disabled_url;
	if ( ! url ) {
		return sprintf(
			/* translators: %s: extension name */
			__( 'This field requires the %s extension.', 'meta-box-builder' ),
			label
		);
	}

	const external = ! url.includes( '/wp-admin/' );
	return createInterpolateElement(
		sprintf(
			/* translators: %s: extension name */
			__( 'This field requires the <a>%s</a> extension.', 'meta-box-builder' ),
			label
		),
		{
			a: <a
				href={ url }
				{ ...( external && { target: '_blank', rel: 'noopener noreferrer' } ) }
			/>,
		}
	);
};

const ExtensionNotice = ( { field, typeInfo } ) => (
	<Notice status="warning" isDismissible={ false } className="mb-extension-notice">
		<strong>{ field.name || field.id }</strong>
		<p>{
			typeInfo?.disabled
				? extensionMessage( typeInfo )
				: sprintf(
					/* translators: %s: field type */
					__( 'Field type %s is not registered. Please activate the plugin or extension that provides it.', 'meta-box-builder' ),
					field.type
				)
		}</p>
	</Notice>
);

export default ExtensionNotice;
