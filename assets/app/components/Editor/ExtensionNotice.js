import { createInterpolateElement } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

const ExtensionNotice = ( { field, typeInfo } ) => {
	const message = typeInfo?.disabled
		? createInterpolateElement(
			sprintf(
				/* translators: %s: extension name */
				__( 'This field requires the <a>%s</a> extension.', 'meta-box-builder' ),
				typeInfo.disabled_label || typeInfo.title
			),
			{ a: <a href={ typeInfo.disabled_url } /> }
		)
		: sprintf(
			/* translators: %s: field type */
			__( 'Field type %s is not registered. Please activate the plugin or extension that provides it.', 'meta-box-builder' ),
			field.type
		);

	return <p className="mb-extension-notice">{ message }</p>;
};

export default ExtensionNotice;
